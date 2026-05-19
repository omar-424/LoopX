-- Create ambassadors table
CREATE TABLE IF NOT EXISTS ambassadors (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  occupation VARCHAR(150) NOT NULL,
  networth VARCHAR(50) NOT NULL,
  image_filename VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed ambassador data
INSERT INTO ambassadors (name, occupation, networth, image_filename) VALUES
  ('Cristiano Ronaldo', 'Professional Footballer', '$1.2 Billion', 'CR7.jpg'),
  ('Lionel Messi',      'Professional Footballer', '$650 Million', 'Messi.jpg'),
  ('Luis Suárez',       'Professional Footballer', '$70 Million',  'Suarez.jpg'),
  ('Antoine Griezmann', 'Professional Footballer', '$60 Million',  'Griezmann.jpg'),
  ('Gareth Bale',       'Professional Footballer', '$145 Million', 'Bale.jpg'),
  ('Conor McGregor',    'Professional Fighter',    '$250 Million', 'McGregor.jpg'),
  ('Cillian Murphy',    'Award-Winning Actor',     '$20 Million',  'Cillian.jpg'),
  ('Hideo Kojima',      'Game Director',           '$50 Million',  'Kojima.jpg');
